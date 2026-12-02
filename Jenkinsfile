pipeline {
    agent any

    environment {
        ENV_TARGET = "${env.BRANCH_NAME == 'main' ? 'prod' : (env.BRANCH_NAME =~ /uat|staging/ ? 'uat' : 'dev')}"
    }

    stages {
        stage('Determine Target Environment') {
            steps {
                echo "🚀 Pipeline triggered on branch: ${env.BRANCH_NAME}"
                echo "🌍 Target Deployment Environment: ${env.ENV_TARGET}"
            }
        }

        stage('Parallel Build & Test') {
            parallel {
                stage('Backend (only_dev_api)') {
                    when {
                        anyOf {
                            changeset "only_dev_api/**"
                            branch 'main'
                            branch 'uat'
                        }
                    }
                    agent { label 'linux-docker' }
                    steps {
                        dir('only_dev_api') {
                            sh 'npm ci'
                            sh 'npm run lint'
                            sh 'npm test'
                            sh "npm run build:${env.ENV_TARGET}"
                        }
                    }
                }

                stage('Flutter Client Quality & Tests') {
                    when {
                        anyOf {
                            changeset "only_dev_app/**"
                            branch 'main'
                            branch 'uat'
                        }
                    }
                    agent { label 'linux-flutter' }
                    steps {
                        dir('only_dev_app') {
                            sh 'flutter pub get'
                            sh 'flutter analyze lib/core/ lib/firebase_options.dart lib/service/local/ lib/data/repositories/'
                            sh 'flutter test'
                        }
                    }
                }

                stage('Web Portal (only_dev_portal)') {
                    when {
                        anyOf {
                            changeset "only_dev_portal/**"
                            branch 'main'
                            branch 'uat'
                        }
                    }
                    agent { label 'linux-docker' }
                    steps {
                        dir('only_dev_portal') {
                            sh 'npm ci'
                            sh 'npm run typecheck'
                            sh 'npm run lint'
                            sh 'npm test'
                            sh 'npm run build'
                        }
                    }
                }
            }
        }

        stage('Trigger Downstream Deployment Pipelines') {
            when {
                anyOf {
                    branch 'develop'
                    branch 'uat'
                    branch 'main'
                }
            }
            steps {
                script {
                    echo "Triggering environment-specific deployment jobs for ${env.ENV_TARGET}..."
                    // build job: 'only-dev-backend-deploy', parameters: [string(name: 'ENVIRONMENT', value: env.ENV_TARGET)]
                    // build job: 'only-dev-web-deploy', parameters: [string(name: 'ENVIRONMENT', value: env.ENV_TARGET)]
                }
            }
        }
    }

    post {
        always {
            cleanWs()
        }
        success {
            echo "CI checks passed for ${env.BRANCH_NAME} [${env.ENV_TARGET}]!"
        }
        failure {
            echo "CI pipeline failed on branch ${env.BRANCH_NAME}."
        }
    }
}
